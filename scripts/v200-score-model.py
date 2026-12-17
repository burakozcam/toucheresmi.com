"""Offline analysis; requires NumPy and SciPy. Never installs/activates a profile."""
import json,sys,time
import numpy as np
from scipy.optimize import linprog
from pathlib import Path

source,output=sys.argv[1:]
if not Path(source).resolve().is_relative_to('/tmp'):
    raise ValueError('Read the private numeric samples from /tmp')
started=time.perf_counter()
data=json.loads(Path(source).read_text());samples=data['samples']
x=np.array([[1]+s['nets'] for s in samples]);y=np.array([s['score'] for s in samples])
# Fixed split chosen before fitting. Holdout scores are never used to tune coefficients.
order=np.random.default_rng(348217).permutation(len(y));train,holdout=order[:100],order[100:]
beta,_,rank,_=np.linalg.lstsq(x[train],y[train],rcond=None)
def metrics(indices,b):
    predicted=x[indices]@b;error=predicted-y[indices]
    return {'count':len(indices),'matchedAtThreeDecimals':int((np.round(predicted,3)==y[indices]).sum()),'meanAbsoluteError':float(abs(error).mean()),'maxAbsoluteError':float(abs(error).max())}
folds=[]
for fold in np.array_split(order,5):
    training=np.setdiff1d(order,fold);b=np.linalg.lstsq(x[training],y[training],rcond=None)[0]
    folds.append({'training':len(training),'validation':metrics(fold,b)})
# Quantization-compatible intervals are descriptive across all 140 observations,
# not a second model used to revise holdout predictions.
a=np.r_[x,-x];upper=np.r_[y+.0005,-y+.0005];intervals=[]
for j in range(5):
    c=np.zeros(5);c[j]=1
    low=linprog(c,A_ub=a,b_ub=upper,bounds=[(None,None)]*5,method='highs')
    high=linprog(-c,A_ub=a,b_ub=upper,bounds=[(None,None)]*5,method='highs')
    intervals.append([float(low.fun),float(-high.fun)] if low.success and high.success else None)
report={'comparableStudents':len(y),'trainingStudents':100,'independentValidationStudents':40,'variables':['intercept','Turkish','Social','Mathematics','Science'],'rank':int(rank),'fullDesignRank':int(np.linalg.matrix_rank(x)),'conditionNumber':float(np.linalg.cond(x)),'trainingCoefficients':beta.tolist(),'training':metrics(train,beta),'holdout':metrics(holdout,beta),'allPredictionsFromTrainingModel':metrics(np.arange(len(y)),beta),'fiveFolds':folds,'roundingCompatibleCoefficientIntervalsAll140':intervals,'keywordCounts':data['keywords'],'publishedCoefficientsFound':False,'publisherFormulaVerified':False,'profileAutomaticallyInstalled':False,'rounding':'Printed values have three decimals; exact internal rounding is unknown. LP intervals use a +/-0.0005 quantization assumption and numerical tolerance, not confidence intervals.','durationMs':(time.perf_counter()-started)*1000}
Path(output).parent.mkdir(parents=True,exist_ok=True);Path(output).write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'students':len(y),'training':report['training'],'holdout':report['holdout']}))
